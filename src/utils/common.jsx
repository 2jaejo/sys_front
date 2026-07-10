const common = {
  test: (payload) => {
    try {
      return "test";
    } catch (error) {
      throw new Error(error.message);
    }
  },


};


export default common;